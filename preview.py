"""Optional, bounded HTTPS metadata lookup. Never send account cookies."""

from urllib.parse import urlsplit, urljoin, quote
from html.parser import HTMLParser
from http.client import HTTPSConnection, HTTPException
import json, re
from urllib.parse import parse_qs
import base64, socket, ipaddress, ssl


def web_url(url):
    try:
        p = urlsplit(url)
        return (
            p.scheme in ("http", "https")
            and p.hostname
            and "." in p.hostname
            and not p.username
            and not p.password
            and not p.port == 0
            and not any(c.isspace() or c == "\\" or ord(c) < 32 for c in url)
        )
    except ValueError:
        return False


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inside = False
        self.title = self.og = ""
        self.images = []

    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self.inside = True
        a = dict(attrs)
        if tag == "meta":
            key = (a.get("property") or a.get("name") or a.get("itemprop") or "").lower()
            content = (a.get("content") or "").strip()
            if key in ("og:image","og:image:url","og:image:secure_url","twitter:image","twitter:image:src","image","thumbnailurl") and content:
                self.images.append(content)
            if key == "og:title" or (key=="twitter:title" and not self.og):
                self.og = content
        if tag=="link" and "image_src" in (a.get("rel") or "").lower() and a.get("href"):
            self.images.append(a["href"])

    def handle_data(self, text):
        if self.inside:
            self.title += text

    def handle_endtag(self, tag):
        if tag == "title":
            self.inside = False


def fetch(url, limit, hops=2):
    if not web_url(url):
        raise ValueError()
    p = urlsplit(url)
    if p.scheme != "https" or p.port not in (None, 443):
        raise ValueError()
    ip = ipaddress.ip_address(socket.gethostbyname(p.hostname))
    if not ip.is_global or ip.is_multicast or ip.is_reserved:
        raise ValueError()
    # Connect only to the checked IPv4 address, keeping the hostname for TLS.
    conn = HTTPSConnection(p.hostname, timeout=3, context=ssl.create_default_context())
    conn._create_connection = lambda addr, *a, **kw: socket.create_connection(
        (str(ip), 443), timeout=3
    )
    try:
        path = quote(p.path or "/", safe="/%:@-._~!$&()*+,;=")
        if p.query:
            path += "?" + quote(p.query, safe="=&%:/?+")
        conn.request(
            "GET",
            path,
            headers={"User-Agent": "StashPreview/1.0", "Accept-Encoding": "identity"},
        )
        r = conn.getresponse()
        if r.status in (301, 302, 303, 307, 308) and hops:
            return fetch(urljoin(url, r.getheader("Location", "")), limit, hops - 1)
        if r.status != 200:
            raise ValueError()
        return url, r.headers.get_content_type(), r.read(limit)
    finally:
        conn.close()


# Larger images are reduced in the browser before they enter SQLite.
MAX_IMAGE = 4 * 1024 * 1024
FAILURES = (HTTPException, OSError, ValueError, AssertionError, OverflowError, RecursionError)


def video_id(url):
    p = urlsplit(url)
    host = (p.hostname or '').lower()
    parts = p.path.strip('/').split('/')
    if host in ('youtu.be','www.youtu.be'):
        key = parts[0]
    elif host in ('youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com'):
        if len(parts) >= 2 and parts[0] in ('shorts','embed','live'):
            key = parts[1]
        else:
            key = parse_qs(p.query).get('v',[''])[0]
    else:
        return None
    return key if re.fullmatch(r'[A-Za-z0-9_-]{11}',key) else None


def encode_image(mime,raw):
    if mime in ('image/jpeg','image/webp','image/png','image/gif','image/avif') and 0 < len(raw) <= MAX_IMAGE:
        return 'data:' + mime + ';base64,' + base64.b64encode(raw).decode()
    return ''


def first_image(urls):
    for candidate in list(dict.fromkeys(urls))[:3]:
        try:
            if candidate.startswith('http://'):
                candidate = 'https://' + candidate[7:]
            _, kind, raw = fetch(candidate, MAX_IMAGE+1)
            cover = encode_image(kind,raw)
            if cover:
                return cover
        except FAILURES:
            continue
    return ''


def preview(url):
    result = {'title':'','cover':''}
    if not web_url(url):
        return result
    try:
        key = video_id(url)
        if key:
            result['cover'] = first_image([
                f'https://i.ytimg.com/vi/{key}/hqdefault.jpg',
                f'https://i.ytimg.com/vi/{key}/mqdefault.jpg'])
            try:
                _,_,raw = fetch('https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D'+key, 32000)
                obj = json.loads(raw)
                if isinstance(obj,dict):
                    result['title'] = str(obj.get('title') or '')[:200]
            except FAILURES:
                pass
            return result
        if url.startswith('http://'):
            url='https://'+url[7:]
        final,kind,raw=fetch(url,MAX_IMAGE+1)
        if kind.startswith('image/'):
            result['cover']=encode_image(kind,raw)
            return result
        if kind not in ('text/html','application/xhtml+xml'):
            return result
        parser=Head()
        parser.feed(raw[:650000].decode('utf-8','ignore'))
        result['title']=result['title'] or ' '.join((parser.og or parser.title).split())[:200]
        result['cover']=first_image([urljoin(final,path) for path in parser.images[:12]])
    except FAILURES:
        pass
    return result
