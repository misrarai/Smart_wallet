# Smart Wallet app icons: one HTML page per asset, rendered to PNG by headless Edge.
DEFS = '''<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#60A5FA"/><stop offset="0.5" stop-color="#2563EB"/><stop offset="1" stop-color="#1E3A8A"/>
  </linearGradient>
  <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E8F0FF"/>
  </linearGradient>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="150%">
    <feDropShadow dx="0" dy="2.2" stdDeviation="2.4" flood-color="#0B1B4D" flood-opacity="0.35"/>
  </filter>
</defs>'''

def star(cx, cy, r, fill):
    k = r * 0.28
    return (f'<path d="M{cx} {cy-r} Q{cx+k} {cy-k} {cx+r} {cy} Q{cx+k} {cy+k} {cx} {cy+r} '
            f'Q{cx-k} {cy+k} {cx-r} {cy} Q{cx-k} {cy-k} {cx} {cy-r}Z" fill="{fill}"/>')

def glyph(mono=False):
    # viewBox 0..100; glyph spans roughly 16..86 x 18..82
    if mono:
        # Android uses only the alpha channel here, so the pocket is cut out with a mask.
        return ('<mask id="m"><rect width="100" height="100" fill="#000"/>'
                '<rect x="24" y="24" width="44" height="22" rx="5" fill="#FFF" transform="rotate(-10 46 35)"/>'
                '<rect x="16" y="34" width="66" height="46" rx="10" fill="#FFF"/>'
                '<rect x="16" y="41" width="66" height="3" fill="#000"/>'
                '<rect x="56" y="49" width="30" height="16" rx="7" fill="#000"/>'
                '<circle cx="66" cy="57" r="3.4" fill="#FFF"/></mask>'
                '<rect width="100" height="100" fill="#FFF" mask="url(#m)"/>' + star(80, 21, 9, '#FFF'))
    return (f'<g filter="url(#sh)">'
            f'<rect x="24" y="24" width="44" height="22" rx="5" fill="#93C5FD" transform="rotate(-10 46 35)"/>'
            f'<rect x="30" y="22" width="44" height="22" rx="5" fill="#34D399" transform="rotate(6 52 33)"/>'
            f'<rect x="16" y="34" width="66" height="46" rx="10" fill="url(#body)"/>'
            f'<rect x="16" y="41" width="66" height="3" fill="#DBEAFE"/>'
            f'<rect x="56" y="49" width="30" height="16" rx="7" fill="#2563EB"/>'
            f'<circle cx="66" cy="57" r="3.4" fill="#FFFFFF"/>'
            f'</g>' + star(80, 21, 9, '#FBBF24') + star(90, 33, 3.6, '#FDE68A'))

def page(name, size, inner, bg=None, scale=1.0, radius=0, mono=False):
    off = 50 - 50 * scale
    bgrect = f'<rect width="100" height="100" rx="{radius}" fill="{bg}"/>' if bg else ''
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 100 100">{DEFS}{bgrect}'
           f'<g transform="translate({off} {off}) scale({scale})">{inner}</g></svg>')
    open(name + '.html', 'w', encoding='utf8').write(
        '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}'
        f'svg{{display:block}}</style></head><body>{svg}</body></html>')

page('icon', 1024, glyph(), 'url(#bg)', 0.80)                         # iOS / store: full square
page('android-icon-foreground', 1024, glyph(), None, 0.58)            # adaptive safe zone
page('android-icon-background', 1024, '', 'url(#bg)')
page('android-icon-monochrome', 1024, glyph(mono=True), None, 0.58)
page('splash-icon', 1024, glyph(), None, 0.92)
page('favicon', 256, glyph(), 'url(#bg)', 0.84, radius=22)
page('preview', 512, glyph(), 'url(#bg)', 0.80, radius=22)            # for checking the look
page('desktop-icon', 1024, glyph(), 'url(#bg)', 0.80, radius=22)
