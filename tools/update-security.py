"""Apply the site's browser security settings to every page.

GitHub Pages cannot send security headers, so they live in each page's <head>:

  * Content-Security-Policy: scripts may only come from this site and cdnjs,
    plus the page's own inline scripts, allowed by their exact SHA-256 hash.
    Form data may only go to this site and Web3Forms; no plugins, no frames,
    no <base> tricks, and plain-http resources are upgraded to https.
  * Subresource Integrity on the GSAP files from cdnjs, so a tampered copy
    is refused by the browser.
  * Referrer-Policy: other sites only ever see the origin, never full URLs.

Run it after editing any inline <script> or inline event handler, otherwise
the browser will block the edited code:

    python tools/update-security.py
"""
import base64
import glob
import hashlib
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SRI = {
    'gsap/3.12.5/gsap.min.js': 'sha512-7eHRwcbYkK4d9g/6tD/mhkf++eoTHwpNM9woBxtPUBWm67zeAfFC+HrdoE2GanKeocly/VxeLvIqwvCdk7qScg==',
    'gsap/3.12.5/ScrollTrigger.min.js': 'sha512-onMTRKJBKz8M1TnqqDuGBlowlH0ohFzMXYRNebz+yOcc5TQr/zAKsthzhuv0hiyUKEiQEQXEynnXCvNTOk50dg==',
}


def sha256(text):
    return "'sha256-%s'" % base64.b64encode(hashlib.sha256(text.encode('utf8')).digest()).decode()


def policy(html):
    scripts = [m.group(2) for m in re.finditer(r'<script(\s[^>]*)?>(.*?)</script>', html, re.S)
               if 'src=' not in (m.group(1) or '') and 'ld+json' not in (m.group(1) or '')]
    handlers = re.findall(r'\son[a-z]+="([^"]*)"', html)
    script_src = ["'self'", 'https://cdnjs.cloudflare.com'] + sorted({sha256(s) for s in scripts})
    if handlers:
        script_src += ["'unsafe-hashes'"] + sorted({sha256(h) for h in handlers})
    parts = [
        "default-src 'self'",
        'script-src ' + ' '.join(script_src),
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data:",
        "media-src 'self'",
        "connect-src 'self' https://api.web3forms.com",
        "form-action 'self' https://api.web3forms.com",
        "frame-src 'none'",
        "worker-src 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "manifest-src 'self'",
        'upgrade-insecure-requests',
    ]
    return '; '.join(parts)


def update(path):
    html = open(path, encoding='utf8').read()
    before = html

    # integrity checks on the CDN scripts
    def add_sri(m):
        tag = m.group(0)
        src = m.group(1)
        for key, value in SRI.items():
            if src.endswith(key) and 'integrity=' not in tag:
                tag = tag.replace('<script ', '<script integrity="%s" crossorigin="anonymous" referrerpolicy="no-referrer" ' % value, 1)
        return tag
    html = re.sub(r'<script [^>]*src="(https://cdnjs\.cloudflare\.com/[^"]+)"[^>]*>', add_sri, html)

    # preloads of the same files must carry the same check, or the browser fetches them twice
    def add_sri_preload(m):
        tag = m.group(0)
        for key, value in SRI.items():
            if m.group(1).endswith(key) and 'integrity=' not in tag:
                tag = tag.replace('<link ', '<link integrity="%s" crossorigin="anonymous" referrerpolicy="no-referrer" ' % value, 1)
        return tag
    html = re.sub(r'<link rel="preload" href="(https://cdnjs\.cloudflare\.com/[^"]+)" as="script"[^>]*>', add_sri_preload, html)

    # nothing here uses Google Analytics
    html = re.sub(r'\n[ \t]*<link rel="dns-prefetch" href="https://www\.google-analytics\.com" />', '', html)

    # referrer policy
    if '<meta name="referrer"' in html:
        html = re.sub(r'<meta name="referrer" content="[^"]*" />', '<meta name="referrer" content="strict-origin-when-cross-origin" />', html)
    else:
        html = re.sub(r'(<meta charset="UTF-8" />\n)', r'\1  <meta name="referrer" content="strict-origin-when-cross-origin" />\n', html, count=1)

    # content security policy, right after the charset so it covers the whole page
    html = re.sub(r'\n[ \t]*<meta http-equiv="Content-Security-Policy" content="[^"]*" />', '', html)
    tag = '  <meta http-equiv="Content-Security-Policy" content="%s" />\n' % policy(html)
    html = re.sub(r'(<meta charset="UTF-8" />\n)', lambda m: m.group(1) + tag, html, count=1)

    if html != before:
        open(path, 'w', encoding='utf8', newline='').write(html)
        return True
    return False


if __name__ == '__main__':
    pages = [os.path.join(ROOT, 'index.html'), os.path.join(ROOT, '404.html')] + sorted(glob.glob(os.path.join(ROOT, '*', 'index.html')))
    for page in pages:
        changed = update(page)
        print(('updated ' if changed else 'ok      ') + os.path.relpath(page, ROOT))
