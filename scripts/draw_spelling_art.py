"""Makes the Special Sounds Spelling pictures from OpenMoji parts (scripts/openmoji/) and our own drawings.
Run: python3 scripts/draw_spelling_art.py (then npm run build)."""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'public' / 'art' / 'spelling'
ART = HERE.parent / 'public' / 'art'
S = 'stroke="#222" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'

def ln(d, w=3, col='#222'): return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def p(d, f): return f'<path d="{d}" fill="{f}" {S}/>'
def c(x, y, r, f): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" {S}/>'
def nest(text, x, y, size, turn=0, flip=False):
    box = re.search(r'viewBox="([^"]+)"', text)[1]
    body = re.search(r'<svg[^>]*>(.*)</svg>', text, re.S)[1]
    body = re.sub(r'\s+id="[^"]*"', '', body) if 'url(#' not in body else body
    move = f'rotate({turn} {x + size / 2} {y + size / 2})' + (f' translate({2 * x + size} 0) scale(-1 1)' if flip else '')
    return f'<g transform="{move}"><svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="{box}">{body}</svg></g>'
# x, y and size are on a 100 by 100 picture. OpenMoji pictures have a margin, so they can hang over the edge.
def om(name, x=-8, y=-8, size=116, turn=0, flip=False): return nest((HERE / 'openmoji' / f'{name}.svg').read_text(), x, y, size, turn, flip)
def ours(name, x=0, y=0, size=100): return nest((ART / f'{name}.svg').read_text(), x, y, size)
def dots(n, cols, r, f):
    rows = n // cols
    gap = 100 / cols
    top = 50 - (rows - 1) * gap / 2
    return ''.join(c(gap * (i % cols + .5), top + gap * (i // cols), r, f) for i in range(n))
SKY = p('M4 8H96V92H4Z', '#a9defa')
CLOUD = 'M{x} {y}q-10 0 -10 -8q0 -8 9 -8q3 -9 13 -7q9 -3 11 6q9 0 9 8q0 9 -10 9Z'
def cloud(x, y): return p(CLOUD.format(x=x, y=y), '#fff')

# A blue vase snapped in two along a zigzag, with the top tipping off and bits on the floor.
VASE = (p('M17 56L27 47L34 58L43 46L51 58L60 47L69 55Q71 74 56 86V93H30V86Q15 74 17 56Z', '#3a8fd6') + ln('M22 71Q43 78 64 71', 4, '#fbd434')
    + '<g transform="translate(13 -9) rotate(24 43 34)">' + p('M17 56L27 47L34 58L43 46L51 58L60 47L69 55Q67 40 54 33V22H32V33Q19 40 17 56Z', '#3a8fd6') + p('M27 14H59V23H27Z', '#fbd434') + '</g>'
    + p('M72 93L78 79L87 93Z', '#3a8fd6') + p('M90 84L98 80L97 90Z', '#3a8fd6') + p('M4 93L8 82L17 93Z', '#3a8fd6')
    + ln('M8 46L2 42M14 36L9 29M22 25L20 16', 3.5, '#d22f27'))

P = {
    'brown': om('brown'), 'break': VASE, 'brain': ours('brain'),
    'bring': om('run', -20, -4, 108) + om('gift', 50, 14, 52),
    'brother': om('boy', -20, -10, 92) + om('boy', 38, 28, 74),
    'drop': om('drop'), 'draw': ln('M8 84Q20 66 30 82T54 80', 5, '#d22f27') + om('crayon', 14, -10, 96, 0),
    'drive': ours('car'), 'dream': om('sleepface', -12, 26, 82) + om('thought', 34, -14, 76), 'drink': om('drink'),
    'price': om('tag') + ln('M62 38Q46 34 46 43T54 50T62 57T46 62M54 32V68', 4),
    'press': c(50, 78, 18, '#d22f27') + om('down', 5, -22, 90),
    'pretty': om('bouquet'), 'present': om('gift'),
    'problem': ln('M6 38Q8 26 17 28T18 44L6 60H26M34 46H48M41 39V53M54 38Q56 26 65 28T66 44L54 60H74M80 42H94M80 52H94', 4.5) + om('question', 28, 58, 46),
    'grow': om('seedling'), 'great': om('thumb'), 'green': om('greencircle'), 'group': om('family'),
    'ground': p('M4 8H96V92H4Z', '#a9defa') + p('M4 48H96V92H4Z', '#8a5a2b') + p('M4 44Q16 38 28 44T52 44T76 44T96 44V56H4Z', '#6cc04a') + ''.join(c(x, y, r, '#c9b39a') for x, y, r in ((22, 74, 5), (50, 80, 4), (72, 70, 6))),
    'small': om('elephant', -14, -10, 98) + om('mouse', 62, 60, 40),
    'smart': om('grad'), 'smile': om('smile'), 'smell': om('nose', -22, -4, 100) + om('flower', 42, 30, 68),
    'smoke': om('fire', 8, 26, 84) + ''.join(c(x, y, r, '#b9bec4') for x, y, r in ((46, 28, 9), (58, 18, 11), (46, 10, 8), (70, 8, 7))),
    'scan': om('barcode') + ln('M2 50H98', 4, '#e0453a'), 'scale': om('scale'),
    'score': om('goal') + om('soccer', 32, 44, 44), 'scary': om('ghost'), 'scout': om('camping', -10, -16, 104) + om('hiking', 40, 48, 56),
    'ski': om('skier'), 'sky': SKY + c(76, 28, 11, '#fbd434') + cloud(24, 46) + cloud(52, 74),
    'skin': om('hand1', -20, 6, 84) + om('hand3', 8, 6, 84) + om('hand5', 36, 6, 84),
    'skip': om('person', 4, -4, 92) + ln('M36 40Q-6 58 26 88Q50 100 74 88Q106 58 64 40', 4, '#d22f27'),
    'skill': om('juggle'),
    'spend': om('moneywings'), 'speak': om('speak'), 'speed': om('racecar', -8, 4, 116) + ln('M8 30H44M20 20H60M2 40H28', 4, '#5ba7dd'),
    'space': p('M4 8H96V92H4Z', '#1c2455') + ''.join(f'<circle cx="{x}" cy="{y}" r="2" fill="#fff"/>' for x, y in ((16, 20), (84, 22), (24, 80), (78, 82), (48, 16), (12, 52), (90, 56))) + om('ringed', 10, 10, 80),
    'special': om('star'),
    'cry': om('cry'), 'crazy': om('zany'), 'cross': p('M41 4H59V30H84V48H59V96H41V48H16V30H41Z', '#a5673f'),
    'crowd': om('man', -14, -12, 66) + om('woman', 22, -14, 66) + om('old', 54, -12, 66) + om('girl', -18, 38, 66) + om('boy', 18, 38, 66) + om('woman', 52, 38, 66),
    'create': om('palette'),
    'twin': om('girl', -20, 8, 84) + om('girl', 36, 8, 84), 'twist': om('pretzel'), 'twice': om('check', -14, 14, 72) + om('check', 42, 14, 72),
    'twelve': dots(12, 4, 10, '#e0453a'), 'twenty': dots(20, 5, 8, '#3a8fd6'),
    'split': om('wood', -6, 12, 100) + om('axe', 20, -30, 86, 160), 'splash': om('wave'), 'splatter': om('splatter'),
    'splinter': om('finger') + ln('M44 28L66 12', 5, '#7a4a1c'), 'splendid': om('trophy'),
    'spring': ours('spring'), 'spread': om('bread', -14, 20, 96) + om('butter', 28, -14, 60) + om('knife', 24, 36, 80, -40), 'spray': om('spray'),
    'sprint': om('run', 0, -8, 116) + ln('M4 34H26M0 50H22M6 66H24', 4, '#5ba7dd'), 'sprinkle': om('donut'),
    'screw': om('screw'), 'screen': om('screen'), 'script': om('script'), 'scream': om('scream'),
    'scratch': om('catw', -14, 10, 90) + ''.join(ln(f'M{x} 16Q{x + 6} 40 {x - 4} 62', 4, '#d22f27') for x in (70, 82, 94)),
    'squad': om('boy', -22, -10, 76) + om('girl', 12, -14, 76) + om('boy', 46, -10, 76) + om('soccer', 27, 52, 46),
    'square': ours('shape-square'),
    'squash': p('M46 18Q44 8 52 4L58 8Q54 12 56 18Z', '#6cc04a') + p('M50 16Q68 16 66 38Q66 48 76 58Q88 94 50 96Q12 94 24 58Q34 48 34 38Q32 16 50 16Z', '#f0b45a') + ln('M42 28Q42 42 36 56M50 26V88M58 28Q58 42 64 56', 2, '#c98a35'),
    'squeeze': om('lemon', -4, -18, 94, 0) + om('drop', 24, 62, 34) + om('drop', 52, 68, 28) + ln('M4 20L16 28M2 40H14M96 20L84 28M98 40H86', 4),
    'squirrel': om('squirrel'),
    'snow': p('M4 8H96V92H4Z', '#b9cfe6') + p('M4 74Q28 62 50 74T96 72V92H4Z', '#fff') + ''.join(f'<circle cx="{x}" cy="{y}" r="4" fill="#fff"/>' for x, y in ((18, 22), (42, 18), (70, 24), (86, 40), (28, 44), (54, 42), (14, 60), (74, 56), (42, 62))),
    'snap': om('snap2') + ln('M56 6L58 14M70 12L64 20M44 8L48 16', 3.5, '#d22f27'), 'snake': ours('snake'), 'sneak': om('ninja'),
    'snack': om('popcorn', -20, -10, 98) + om('cookie', 42, 38, 64),
    'slip': om('run', 6, -20, 96, 62, True) + om('banana', -4, 56, 48, 20), 'slow': om('snail'), 'slide': om('slide'), 'sleep': ours('sleep'), 'slice': om('pizza'),
    'street': om('road'), 'strong': om('lifter'), 'strike': om('bowling'), 'strange': om('alien'), 'straight': om('ruler'),
    'swim': om('swim'), 'sweep': om('broom'), 'sweet': om('candy'),
    'swing': ln('M10 94L26 10M90 94L74 10M26 94L26 10M74 94L74 10', 5, '#5b6b7a') + ln('M20 10H80', 6, '#5b6b7a') + ln('M38 12L46 66M56 12L64 66', 3) + p('M42 66H70V73H42Z', '#e0453a'),
    'switch': p('M24 6H76V94H24Z', '#f4f1e6') + p('M40 32H60V68H40Z', '#d8d4c4') + p('M42 34H58V50H42Z', '#fff') + c(50, 18, 2.5, '#9aa3ad') + c(50, 82, 2.5, '#9aa3ad'),
}
if __name__ == '__main__':
    for name, body in P.items():
        (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 104 104">{body}</svg>\n')
    print(len(P), 'pictures')
