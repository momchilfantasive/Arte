#!/usr/bin/env python3
"""Imports the blog and legal pages from artedellusso.es into content/ (repeatable; overwrites).

    python3 tools/import-content.py            # downloads, or reuses .import-cache/
    python3 tools/import-content.py --refresh  # downloads everything again

Writes content/blog/<lang>/<slug>.json (one article: metadata + clean HTML body, plus the original
URL for redirects), content/blog/index.json (cards for the listing), content/legal/<slug>.json and
public/img/journal/. The bodies use only plain semantic tags, so they convert directly to Sanity
Portable Text. Needs beautifulsoup4, lxml, Pillow and curl.
"""
import html, json, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup, NavigableString
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://artedellusso.es'
CACHE = ROOT / '.import-cache'
KEEP = {'p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'br', 'hr', 'blockquote',
        'table', 'thead', 'tbody', 'tr', 'th', 'td'}
# Topics do not exist on the old site: first match on the slug wins.
TOPICS = [
    ('guides', r'^how-to|how-high|^como-limpiar'),
    ('outdoor', r'awning|pergola|outdoor|sombra|verano|jardin|balcony|skylight'),
    ('curtains', r'curtain|cortina|visillo|fabric'),
    ('blinds', r'blind'),
    ('interiors', r'interior|decor|style|light|season|otonal'),
    ('news', r'.'),
]
SOLUTION = {'curtains': 'curtains.html', 'outdoor': 'outdoor.html', 'blinds': 'solutions.html#blinds',
            'guides': 'solutions.html', 'interiors': 'solutions.html', 'news': 'showrooms.html'}
LEGAL = {'data-policy': ('privacy-policy', 'Privacy policy'),
         'data-policy/legal-advice': ('legal-notice', 'Legal notice'),
         'data-policy/politica-de-cookies': ('cookies-policy', 'Cookies policy')}


def get(url):
    f = CACHE / (re.sub(r'\W+', '_', url) + '.bin')
    if not f.exists() or not f.stat().st_size:
        subprocess.run(['curl', '-sL', '--fail', '-m', '40', '-A', 'Mozilla/5.0', url, '-o', str(f)])
    return f if f.exists() and f.stat().st_size else None


def page(path):
    f = get(f'{SITE}/{path}')
    return BeautifulSoup(f.read_text('utf-8', 'ignore'), 'lxml') if f else None


def link(href, slugs):
    """Old address -> new page (external links stay)."""
    u = urlparse(urljoin(SITE, (href or '').strip()))
    if u.scheme not in ('http', 'https'):
        return href if u.scheme in ('mailto', 'tel') else None
    if u.netloc.replace('www.', '') != 'artedellusso.es':
        return u.geturl()
    p = re.sub(r'^/(es|en)(?=/)', '', u.path).strip('/')
    if p.startswith('blog/') and p[5:] in slugs:
        return f'journal-{p[5:]}.html'
    for prefix, to in (('products/curtains', 'curtains.html'), ('products/electric', 'curtains.html#details'),
                       ('products/outdoor', 'outdoor.html'), ('products/blinds', 'solutions.html#blinds'),
                       ('products/carpets', 'solutions.html#carpets'), ('products/wallpapers', 'solutions.html#wallcoverings'),
                       ('products', 'solutions.html'), ('blog', 'journal.html'), ('contacts', 'contact.html'),
                       ('about-us', 'about.html'), ('portfolio', 'projects.html'),
                       *((k, f'{v[0]}.html') for k, v in sorted(LEGAL.items(), reverse=True))):
        if p.startswith(prefix):
            return to
    return 'index.html'


def clean(nodes, slugs):
    doc = BeautifulSoup('<div></div>', 'lxml').div
    for n in list(nodes):
        doc.append(n.extract())
    for t in doc.find_all(['script', 'style', 'svg', 'form', 'img', 'iframe']):
        t.decompose()
    for t in doc.find_all('h1'):
        t.name = 'h2'
    blocks = ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'table', 'div', 'section', 'blockquote']
    for t in reversed(doc.find_all(['div', 'section', 'dd', 'dt'])):   # a box with bare text is a paragraph
        if not t.find(blocks):
            t.name = 'p'
    for t in doc.find_all('b'):
        t.name = 'strong'
    for t in doc.find_all(True):
        if t.name not in KEEP:
            t.unwrap()
            continue
        href = link(t.get('href'), slugs) if t.name == 'a' else None
        t.attrs = {}
        if t.name == 'a':
            if not href:
                t.unwrap()
                continue
            t['href'] = href
            if href.startswith('http'):
                t['target'], t['rel'] = '_blank', 'noopener'
    for t in doc.find_all(['h2', 'h3', 'h4']):          # headings: no bold inside
        for s in t.find_all(['strong', 'em', 'br']):
            s.unwrap()
    doc.smooth()
    for s in doc.find_all(string=True):
        s.replace_with(NavigableString(re.sub(r'[ \t\r\n\xa0]+', ' ', s)))
    for t in reversed(doc.find_all(['strong', 'em', 'a', 'p', 'li', 'ul', 'ol', 'h2', 'h3', 'h4'])):
        if not t.get_text(strip=True):
            t.replace_with(' ') if t.name in ('strong', 'em', 'a') else t.decompose()
    for i, t in enumerate(doc.find_all('h2')):
        t['id'] = f'part-{i + 1}'
    out = doc.decode_contents()
    if not slugs:       # legal pages: loose text broken with <br> becomes paragraphs
        parts = re.split(r'(<(?:p|h\d|ul|ol|table)\b[\s\S]*?</(?:p|h\d|ul|ol|table)>)', out)
        out = ''.join(p if i % 2 else ''.join(f'<p>{x.strip()}</p>' for x in re.split(r'<br\s*/?>', p) if x.strip()) for i, p in enumerate(parts))
        out = re.sub(r'<p>[\s\S]*?</p>', lambda m: re.sub(r'(?:\s*<br\s*/?>\s*)+', '</p><p>', m[0]), out)
        out = re.sub(r'<p>\s*(?:<strong>\s*</strong>)?\s*</p>', '', out)
        out = re.sub(r'<p>((?:<strong>)?\d+(?:\.\d+)*\.? [^<.]{3,70}(?:</strong>)?)</p>', lambda m: '<h3>' + re.sub('<[^>]+>', '', m[1]) + '</h3>', out)
        return re.sub(r'\s*\n\s*', ' ', out).strip()
    return re.sub(r'\s*\n\s*|(?<=>)\s+(?=</?(?:p|h\d|ul|ol|li|t\w+)\b)', '', doc.decode_contents()).strip()


def picture(src, name):
    f = get(urljoin(SITE, src))
    if not f:
        return None
    out = ROOT / 'public/img/journal'
    im = Image.open(f).convert('RGB')
    im.thumbnail((1600, 1600), Image.LANCZOS)
    im.save(out / f'{name}.jpg', quality=80, optimize=True, progressive=True)
    size = im.size
    im.thumbnail((800, 1000), Image.LANCZOS)
    im.save(out / f'{name}-s.jpg', quality=78, optimize=True, progressive=True)
    return size


def article(lang, slug, slugs):
    s = page(('es/' if lang == 'es' else '') + f'blog/{slug}/')
    cell = s and s.select_one('section.SingleArticle .cell')
    if not cell or not cell.select_one('.img-wrapper img'):
        return None
    when = re.search(r'(\d+)\.(\d+)\.(\d{4})', cell.select_one('.date').get_text())
    author = cell.select_one('.user-name')
    author = author.get_text(strip=True) if author else ''
    wrap = cell.select_one('.img-wrapper')
    body = clean(wrap.find_next_siblings(), slugs)
    text = BeautifulSoup(body, 'lxml').get_text(' ', strip=True)
    meta = s.select_one('meta[name=description]')
    first = BeautifulSoup(body, 'lxml').find('p')
    summary = (meta and html.unescape(meta.get('content', '')).strip()) or (first.get_text(' ', strip=True) if first else '')
    return {
        'slug': slug, 'lang': lang, 'title': re.sub(r'\s+', ' ', cell.h1.get_text(' ', strip=True)),
        'date': f'{when[3]}-{int(when[2]):02d}-{int(when[1]):02d}',
        'author': 'Arte del Lusso' if author in ('', 'Default Admin') else author,
        'minutes': max(1, round(len(text.split()) / 220)),
        'topic': next(t for t, rx in TOPICS if re.search(rx, slug)),
        'summary': re.sub(r'\s+', ' ', summary), 'image': f'img/journal/{slug}.jpg', 'imageSource': wrap.img['src'],
        'sourceUrl': f"{SITE}/{'es/' if lang == 'es' else ''}blog/{slug}/", 'body': body}


def main():
    if '--refresh' in sys.argv:
        shutil.rmtree(CACHE, ignore_errors=True)
    CACHE.mkdir(exist_ok=True)
    (ROOT / 'public/img/journal').mkdir(parents=True, exist_ok=True)
    urls = re.findall(r'<loc>([^<]+)', get(f'{SITE}/sitemap.xml/sitemap/SilverStripe-CMS-Model-SiteTree/1').read_text())
    slugs = [u.split('/blog/')[1].strip('/') for u in urls if '/blog/' in u and u.split('/blog/')[1].strip('/')]
    index = {}
    for lang in ('en', 'es'):
        out = ROOT / 'content/blog' / lang
        out.mkdir(parents=True, exist_ok=True)
        with ThreadPoolExecutor(5) as ex:
            got = [a for a in ex.map(lambda x: article(lang, x, set(slugs)), slugs) if a]
        got.sort(key=lambda a: a['date'], reverse=True)
        for a in got:
            (out / f"{a['slug']}.json").write_text(json.dumps(a, ensure_ascii=False, indent=1) + '\n', 'utf-8')
        index[lang] = [{k: a[k] for k in ('slug', 'title', 'date', 'topic', 'minutes', 'summary')} for a in got]
        missing = sorted(set(slugs) - {a['slug'] for a in got})
        print(f'{lang}: {len(got)} of {len(slugs)} articles', '| no page:' if missing else '', *missing)
        if lang == 'en':
            with ThreadPoolExecutor(5) as ex:
                bad = [a['slug'] for a, size in zip(got, ex.map(lambda a: picture(a['imageSource'], a['slug']), got)) if not size]
            print('images missing:', bad or 'none')
    (ROOT / 'content/blog/index.json').write_text(json.dumps(index, ensure_ascii=False, indent=1) + '\n', 'utf-8')
    for path, (slug, title) in LEGAL.items():
        s = page(path + '/')
        for t in s.select('header, footer, nav, script, style, form'):
            t.decompose()
        h = s.find('h1')
        body = clean(list(h.next_siblings), set()) if h else ''
        (ROOT / f'content/legal/{slug}.json').write_text(json.dumps({
            'slug': slug, 'title': title, 'summary': f'{title} of Arte del Lusso.', 'sourceUrl': f'{SITE}/{path}/', 'body': body},
            ensure_ascii=False, indent=1) + '\n', 'utf-8')
        print(slug, len(re.sub('<[^>]+>', ' ', body).split()), 'words')


if __name__ == '__main__':
    main()
